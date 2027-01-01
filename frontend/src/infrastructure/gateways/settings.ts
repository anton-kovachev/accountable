import type { SettingsGateway } from "@/application/ports";
import type { Settings } from "@/domain/settings";

import { http } from "../http-client";
import { fromApi, toApi } from "../mappers";

const PATH = "/api/settings";

export const settingsGateway: SettingsGateway = {
  get: async () => fromApi<Settings>(await http.get(PATH)),
  update: async (settings) => fromApi<Settings>(await http.patch(PATH, toApi(settings))),
};
