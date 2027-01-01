import "@testing-library/jest-dom/vitest";

import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// With every test file running at once, a first render can take longer than the 1 second default.
configure({ asyncUtilTimeout: 5000 });

afterEach(cleanup);
