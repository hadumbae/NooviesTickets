"use client";

import {Button} from "@mantine/core";

/** Client component: click handlers only run in the browser, so this needs `"use client"`. */
export function UpAndRunningButton() {
    return (
        <Button onClick={() => console.log("Up And Running")}>
            Up And Running
        </Button>
    );
}
