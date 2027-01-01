import type { OrganizationGateway } from "@/application/ports";
import type { Organization, OrganizationDetail } from "@/domain/organization";

import { http } from "../http-client";
import { fromApi, toApi } from "../mappers";

const PATH = "/api/organizations";

const one = async (response: Promise<unknown>) => fromApi<Organization>(await response);

export const organizationGateway: OrganizationGateway = {
  async list({ search, includeRetired }) {
    return fromApi<Organization[]>(
      await http.get(PATH, { search, include_retired: includeRetired }),
    );
  },
  async get(id, { includeRetired, includeCancelled }) {
    return fromApi<OrganizationDetail>(
      await http.get(`${PATH}/${id}`, {
        include_retired: includeRetired,
        include_cancelled: includeCancelled,
      }),
    );
  },
  create: (values) => one(http.post(PATH, toApi(values))),
  update: (id, values) => one(http.patch(`${PATH}/${id}`, toApi(values))),
  retire: (id) => one(http.post(`${PATH}/${id}/retire`)),
  restore: (id) => one(http.post(`${PATH}/${id}/restore`)),
};
