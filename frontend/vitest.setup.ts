import "@testing-library/jest-dom/vitest";

import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

import { stubLocale } from "./tests/locale";

// With every test file running at once, a first render can take longer than the 1 second default.
configure({ asyncUtilTimeout: 5000 });

// Dates and numbers follow the browser's locale. The tests fix it, whatever the computer's own is.
stubLocale("en-US");

afterEach(cleanup);
