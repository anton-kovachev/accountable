import type { DashboardGateway } from "@/application/ports";
import type { Dashboard } from "@/domain/dashboard";

import { http } from "../http-client";
import { fromApi } from "../mappers";

export const dashboardGateway: DashboardGateway = {
  async get() {
    return fromApi<Dashboard>(await http.get("/api/dashboard"));
  },
};
