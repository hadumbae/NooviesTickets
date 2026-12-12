import {expect} from "vitest";
import {UserPersonalNameSchema} from "./UserPersonalNameSchema";
import {UserEmailSchema} from "./UserEmailSchema";
import {UserUniqueCodeSchema} from "./UserUniqueCodeSchema";
import {UserRolesSchema} from "./UserRolesSchema";
import {createSchemaTests, SchemaTestTask} from "../../../../utility/testing/createSchemaTests";

const nameTasks: SchemaTestTask<typeof UserPersonalNameSchema>[] = [
    {success: true, description: "names of 3 to 255 characters", values: ["Ana", "Jane Doe", "a".repeat(255)]},
    {
        success: true,
        description: "surrounding spaces are trimmed",
        values: ["  Jane Doe  "],
        callback: (result) => {
            if (result.success) expect(result.data).toBe("Jane Doe");
        },
    },
    {success: false, description: "too short once trimmed, too long or not a string", values: ["Jo", "  Jo  ", "a".repeat(256), 42, null]},
];

const emailTasks: SchemaTestTask<typeof UserEmailSchema>[] = [
    {success: true, description: "valid email addresses", values: ["jane.doe@example.com", "a@b.co"]},
    {success: false, description: "invalid, too long or not a string", values: ["jane", "jane@", `${"a".repeat(250)}@example.com`, 42]},
];

const codeTasks: SchemaTestTask<typeof UserUniqueCodeSchema>[] = [
    {success: true, description: "codes in USR-XXXXX-XXXXX format", values: ["USR-K9P2W-LM4X1", "USR-00000-ZZZZZ"]},
    {success: false, description: "wrong format or case", values: ["usr-k9p2w-lm4x1", "USR-K9P2-LM4X1", "K9P2W-LM4X1", ""]},
];

const rolesTasks: SchemaTestTask<typeof UserRolesSchema>[] = [
    {success: true, description: "role lists that include USER", values: [["USER"], ["USER", "ADMIN"]]},
    {success: false, description: "empty, missing USER, unknown roles or not an array", values: [[], ["ADMIN"], ["USER", "OWNER"], "USER", null]},
];

createSchemaTests({name: "UserPersonalNameSchema", schema: UserPersonalNameSchema, suites: [{description: "user name", tasks: nameTasks}]});
createSchemaTests({name: "UserEmailSchema", schema: UserEmailSchema, suites: [{description: "user email", tasks: emailTasks}]});
createSchemaTests({name: "UserUniqueCodeSchema", schema: UserUniqueCodeSchema, suites: [{description: "user unique code", tasks: codeTasks}]});
createSchemaTests({name: "UserRolesSchema", schema: UserRolesSchema, suites: [{description: "user roles", tasks: rolesTasks}]});
