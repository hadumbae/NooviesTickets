import {z} from "zod";
import {expect} from "vitest";
import {generateUserSchema} from "./generateUserSchema";
import {createSchemaTests, SchemaTestTask} from "../../../../utility/testing/createSchemaTests";
import {generateObjectIdPlaceholder} from "../../../../utility/testing/generateObjectIdPlaceholder";

const UserSchema = generateUserSchema(z.string());

const validUser = {
    _id: generateObjectIdPlaceholder(),
    name: "Jane Doe",
    email: "jane.doe@example.com",
    uniqueCode: "USR-K9P2W-LM4X1",
    status: "ACTIVE",
    roles: ["USER"],
};

const tasks: SchemaTestTask<typeof UserSchema>[] = [
    {success: true, description: "user and admin users", values: [validUser, {...validUser, roles: ["USER", "ADMIN"]}]},
    {
        success: false,
        description: "empty object reports every field",
        values: [{}],
        callback: (result) => {
            if (!result.success) {
                expect(result.error.issues.map(({path}) => path[0])).toEqual(["_id", "name", "email", "uniqueCode", "status", "roles"]);
            }
        },
    },
    {
        success: false,
        description: "no roles",
        values: [{...validUser, roles: []}],
        callback: (result) => {
            if (!result.success) {
                expect(result.error.issues.map(({message}) => message)).toEqual([
                    "Must have at least one role.",
                    "Must include the 'USER' role.",
                ]);
            }
        },
    },
    {success: false, description: "missing the USER role", values: [{...validUser, roles: ["ADMIN"]}]},
    {success: false, description: "ID that fails the injected ID schema", values: [{...validUser, _id: 42}]},
];

createSchemaTests({name: "generateUserSchema", schema: UserSchema, suites: [{description: "user", tasks}]});
